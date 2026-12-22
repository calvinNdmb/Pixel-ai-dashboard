"""Pixel's keyboard (the Stream Deck) with « Cartes » on his screen: a key per card, « Veille », dark when he sleeps.

    python3 tests/test_touches.py        (from pixel-app; Node.js for the last check; IMAGE_TOUCHES=file.png draws the keys)"""
import asyncio
import io
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
import server  # noqa: E402
from pixel import cartes, exos, touches  # noqa: E402
from pixel.deck import Deck  # noqa: E402
from pixel.state import Hub  # noqa: E402

rate = 0


def ok(nom, bon, plus=""):
    global rate
    print(f"{'ok  ' if bon else 'RATÉ'} {nom}{'' if bon else ' : ' + str(plus)}")
    rate += not bon


class FauxDeck:
    def __init__(self):
        self.images, self.lumiere = {}, None

    def key_image_format(self):
        return {"size": (72, 72), "format": "PNG", "flip": (False, False), "rotation": 0}

    def set_key_image(self, k, img):
        self.images[k] = bytes(img)

    def set_brightness(self, b):
        self.lumiere = b

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def neuf(ui=None):
    hub, d = Hub({"ui": ui or {}}, True), Path(tempfile.mkdtemp())
    server.core_actions(hub, d)
    exos.setup(hub, d)
    hub.exos_task.cancel()
    c = cartes.setup(hub, d)
    c.task.cancel()
    dk = Deck(hub, {})
    dk.deck = FauxDeck()
    return hub, dk, d


async def dessine(hub, dk):
    dk.sync(hub.snapshot())
    for _ in range(100):                            # drawn in the background
        if len(dk.deck.images) == 15:
            break
        await asyncio.sleep(0.02)
    await asyncio.sleep(0.15)


def noires(dk):
    from PIL import Image
    return all(Image.open(io.BytesIO(b)).convert("RGB").getextrema() == ((0, 0),) * 3 for b in dk.deck.images.values())


async def main():
    hub, dk, d = neuf()
    await dessine(hub, dk)
    noms = [dk.cache[i][0] for i in range(15)]
    ok("ten keys: the home screen and his nine cards", noms[:10] == [n for _, n in touches.CARTES], noms)
    ok("« Veille » in the bottom right corner", noms[14] == "Veille", noms)
    ok("the open card has the frame, alone", [i for i in range(15) if dk.cache[i][5]] == [0])
    ok("every key was really drawn, lit", len(dk.deck.images) == 15 and dk.deck.lumiere == 70 and not noires(dk), dk.deck.lumiere)

    for i, (carte, nom) in enumerate(touches.CARTES):
        avant = (hub.s["cartes"]["ouvre"] or {}).get("id", 0)
        await dk.press(i)
        o = hub.s["cartes"]["ouvre"]
        if not (o["ecran"] == carte and o["id"] > avant):
            ok(f"the key « {nom} » opens its card", False, o)
    ok("each key asks for its card, a new request each time", o["ecran"] == "reglages")
    await hub.dispatch("cartes.ecran", {"ecran": "jeux"})
    dk.sync(hub.snapshot())
    ok("the page says what is shown: the frame follows, even for a card the server has no screen for", [i for i in range(15) if dk.cache[i][5]] == [4])
    await hub.dispatch("cartes.ecran", {"ecran": "nimporte"})
    await hub.dispatch("cartes.ouvrir", {"ecran": "/etc"})
    ok("an unknown card is dropped", hub.s["cartes"]["ecran"] == "jeux" and hub.s["cartes"]["ouvre"]["ecran"] == "reglages")
    ok("none of it is saved", "ecran" not in ((d / "cartes.json").read_text() if (d / "cartes.json").exists() else ""))

    # the four keys of the open card
    await hub.dispatch("cartes.ecran", {"ecran": "accueil"})
    await dk.press(11)
    ok("at home, « Danse » makes him dance", hub.s["anim"]["id"] == "danse", hub.s["anim"])
    from pixel import anims
    ok("his four moves exist", all(k["args"]["id"] in anims.BY_ID for k in touches.actions("accueil", hub.s)))
    for carte in ("lumieres", "minuteur", "parler", "reglages", "ecole", "exo", "pixel", "jeux", "meteo"):
        ks = touches.actions(carte, hub.s)
        if len(ks) != 4 or any(k and not (k["label"] and k["action"]) for k in ks):
            ok(f"four keys on « {carte} »", False, ks)
    await hub.dispatch("cartes.ecran", {"ecran": "jeux"})
    await dk.press(10)
    ok("an empty key does nothing", hub.s["anim"]["id"] == "danse" and hub.s["cartes"]["ouvre"]["ecran"] == "reglages")

    # asleep: dark, and any key wakes him
    await dk.press(14)
    ok("« Veille » asks for the night", hub.s["cartes"]["ouvre"]["ecran"] == "nuit")
    for etat, screen in (("nuit", "veille"), ("noir", "reglages")):
        await hub.dispatch("cartes.ecran", {"ecran": etat})
        await hub.dispatch("screen.show", {"screen": screen})
        dk.deck.images.clear()
        dk.cache.clear()
        await dessine(hub, dk)
        ok(f"« {etat} »: the keyboard is off, light and pictures", dk.deck.lumiere == 0 and len(dk.deck.images) == 15 and noires(dk), dk.deck.lumiere)
        await dk.press(7)
        ok("…any key wakes him, and opens nothing else", hub.s["cartes"]["ouvre"]["ecran"] == "accueil", hub.s["cartes"]["ouvre"])
        await hub.dispatch("cartes.ecran", {"ecran": "accueil"})
        await hub.dispatch("screen.show", {"screen": "visage"})
        await dessine(hub, dk)
        ok("…and the keys come back", dk.deck.lumiere == 70 and dk.cache[7][0] == "Minuteur" and not noires(dk), dk.deck.lumiere)
    await hub.dispatch("cartes.ecran", {"ecran": "nuit"})
    hub.s["reveil"] = {"ring": 5}
    await dessine(hub, dk)
    ok("the alarm rings: its two keys light up in the dark", dk.deck.lumiere == 70 and dk.cache[6][0].startswith("Encore") and dk.cache[8][0].startswith("Je suis") and dk.cache[0][0] == "")
    hub.s["reveil"] = {"ring": 0}

    # an exercise answers on the keys, on its own card only
    await hub.dispatch("cartes.ecran", {"ecran": "exo"})
    await hub.dispatch("exos.nouveau", {"mode": "table", "table": 7})
    await dessine(hub, dk)
    ok("an exercise open: its digits on the keys", [dk.cache[i][0] for i in range(10)] == list("1234567890") and dk.cache[14][0] == "Fini")
    await hub.dispatch("cartes.ecran", {"ecran": "jeux"})
    dk.sync(hub.snapshot())
    ok("another card: his cards again", dk.cache[0][0] == "Accueil")
    await hub.dispatch("cartes.ecran", {"ecran": "exo"})
    await dk.press(14)
    ok("« Fini » gives the cards back", dk.cache[14][0] == "Veille", dk.cache[14])

    planche = []
    await hub.dispatch("cartes.ecran", {"ecran": "accueil"})
    for nom in touches.THEMES:
        hub.s["cartes"]["theme"] = nom
        dk.cache.clear()
        dk.deck.images.clear()
        await dessine(hub, dk)
        planche.append(dict(dk.deck.images))
    ok("the keys are drawn in all his themes", all(len(x) == 15 for x in planche) and len({p[1] for p in planche}) == len(planche))
    if os.environ.get("IMAGE_TOUCHES"):
        from PIL import Image
        im = Image.new("RGB", (3 * 480, 2 * 300), (24, 24, 26))
        for t, p in enumerate(planche):
            for i, b in p.items():
                im.paste(Image.open(io.BytesIO(b)).convert("RGB"), (t % 3 * 480 + 24 + i % 5 * 88, t // 3 * 300 + 22 + i // 5 * 88))
        im.save(os.environ["IMAGE_TOUCHES"])

    # the old page keeps its keys, and goes dark too
    hub, dk, _ = neuf({"interface": "ancienne"})
    dk.sync(hub.snapshot())
    ok("[ui] interface = \"ancienne\": the old keys", dk.cache[0][0] == "Visage" and dk.cache[9][0] == "Veille")
    await dk.press(9)
    await dessine(hub, dk)
    ok("…dark too when he sleeps", hub.s["screen"] == "veille" and dk.deck.lumiere == 0 and noires(dk))
    await dk.press(3)
    ok("…and any key wakes him", hub.s["screen"] == "visage")

    if shutil.which("node"):
        r = subprocess.run(["node", str(HERE / "tools" / "touches.js"), "--verifie"], capture_output=True, text=True)
        ok("the drawings and the colours are those of web/cartes", r.returncode == 0, r.stdout.strip() or r.stderr[-300:])
    print(f"{rate} raté(s)" if rate else "tout va bien")


asyncio.run(main())
sys.exit(1 if rate else 0)
