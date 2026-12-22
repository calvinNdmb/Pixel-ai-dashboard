"""Stream Deck MK.2: draws the 15 keys in Pixel's green-screen style and sends presses to the hub.

While an exercise is open on his face (pixel/exos.py), the keys answer it instead (keys.exo_keys): the digits and OK when
the answer is a whole number, else the 4 answers; then Suivant, Encore, Fini. The number being typed is kept here.
With « Cartes » on Pixel's screen, every card has its key (pixel/touches.py). Pixel asleep: the keys go dark, any key wakes him."""
import asyncio
import logging
import os
import time
from concurrent.futures import ThreadPoolExecutor

from . import touches
from .keys import NAV, TYPED_MAX, exo_keys

log = logging.getLogger("pixel.deck")
ALARM_KEYS = {6: ("Encore\n5 min", "reveil.snooze"), 8: ("Je suis\ndebout", "reveil.stop")}
WEB = os.path.join(os.path.dirname(__file__), "..", "web")
DEJAVU = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
# key colours per theme: text, background, current screen (text, background), row-3 actions
STYLES = {
    "retro": {"fg": (70, 255, 130), "bg": (8, 16, 11), "cur": ((8, 16, 11), (70, 255, 130)), "act": (255, 179, 71), "font": [DEJAVU]},
    "moderne": {"fg": (232, 236, 255), "bg": (21, 27, 51), "cur": ((12, 17, 36), (127, 243, 255)), "act": (255, 184, 107), "font": [os.path.join(WEB, "Fredoka.ttf"), DEJAVU]},
    "manga": {"fg": (27, 27, 31), "bg": (251, 247, 238), "cur": ((251, 247, 238), (27, 27, 31)), "act": (232, 56, 79), "font": [os.path.join(WEB, "Bangers-Regular.ttf"), DEJAVU]},
    "neon": {"fg": (63, 246, 255), "bg": (12, 5, 34), "cur": ((12, 5, 34), (255, 79, 216)), "act": (255, 160, 61), "font": [os.path.join(WEB, "ChakraPetch-SemiBold.ttf"), DEJAVU]},
    "croquis": {"fg": (44, 44, 48), "bg": (251, 248, 239), "cur": ((24, 24, 27), (255, 233, 77)), "act": (210, 65, 44), "font": [os.path.join(WEB, "PatrickHand-Regular.ttf"), DEJAVU]},
    "lcd": {"fg": (32, 44, 24), "bg": (197, 208, 139), "cur": ((197, 208, 139), (32, 44, 24)), "act": (58, 76, 36), "font": [os.path.join(WEB, "PixelifySans.ttf"), DEJAVU]},
}


class Deck:
    def __init__(self, hub, cfg):
        self.hub, self.cfg = hub, cfg
        self.deck, self.cache, self.bright = None, {}, None
        self.typed, self.typed_id = "", None        # the number being typed on the keys, and the exercise it answers
        self.loop = asyncio.get_running_loop()
        self.fil = ThreadPoolExecutor(1, "deck")      # one drawing at a time, in order: keys turned off stay off
        hub.listeners.append(self.sync)
        hub.s["settings"]["deck"] = "recherche…"

    async def connect(self):
        """Called periodically: (re)opens the first Stream Deck found."""
        if self.deck is not None:
            return
        try:
            from StreamDeck.DeviceManager import DeviceManager
        except ImportError:
            self.hub.s["settings"]["deck"] = "bibliothèque streamdeck absente"
            return
        try:
            decks = [d for d in DeviceManager().enumerate() if d.is_visual()]
        except Exception as e:                      # hidapi missing, no permission...
            msg = str(e)
            self.hub.s["settings"]["deck"] = ("pilote USB manquant (sudo apt install libhidapi-libusb0)" if "HID" in msg
                                              else "accès refusé (règle udev, voir install.sh)" if "ermission" in msg else f"erreur : {msg[:60]}")
            return
        if not decks:
            self.hub.s["settings"]["deck"] = "non branché"
            return
        d = decks[0]
        d.open()
        d.reset()
        d.set_key_callback(self._pressed)
        self.deck, self.cache, self.bright = d, {}, None
        self.hub.s["settings"]["deck"] = f"{d.deck_type()} ({d.key_count()} touches)"
        log.info("Stream Deck connected: %s", d.deck_type())
        self.sync(self.hub.snapshot())

    def _pressed(self, deck, key, down):            # runs in the Stream Deck's thread
        if down:
            asyncio.run_coroutine_threadsafe(self.press(key), self.loop)

    def _cartes(self, s):
        """« Cartes » is on his screen, not the old page ([ui] interface = "ancienne")."""
        return bool(s.get("cartes")) and self.hub.cfg.get("ui", {}).get("interface") != "ancienne"

    def _eteint(self, s):
        return touches.eteint(s) if self._cartes(s) else s.get("screen") == "veille"

    def _exo(self, s):
        """The keys of the exercise open on his face (keys.exo_keys), or None: then the keys are the usual ones."""
        ouvert = s.get("screen") == "visage" and (not self._cartes(s) or touches.ici(s) == "exo")
        cur = (s.get("exos") or {}).get("cur") if ouvert else None
        if not cur or cur.get("etat") != "question" or cur.get("id") != self.typed_id:
            self.typed, self.typed_id = "", (cur or {}).get("id")       # another question: nothing typed yet
        return exo_keys(cur, self.typed)

    async def press(self, key):
        s = self.hub.s
        if "sys" in s:                              # a key is someone there (his page counts it), and it lights a dark screen
            s["sys"]["touche"] = int(time.time() * 1000)
            self.hub.mark()
            if s["sys"].get("noir"):
                await self.hub.dispatch("sys.ecran", {"on": True})
        ring = s.get("reveil", {}).get("ring")
        if ring:
            if key in ALARM_KEYS:
                await self.hub.dispatch(ALARM_KEYS[key][1], {"ring": ring})
            return
        if self._eteint(s):                         # the keys are dark: any of them wakes him, and does nothing else
            await self.hub.dispatch(*(("cartes.ouvrir", {"ecran": "accueil"}) if self._cartes(s) else ("screen.show", {"screen": "visage"})))
            return
        exo = self._exo(s)
        if exo is not None:                         # an exercise is open: the keys answer it
            k = exo[key] if key < len(exo) else None
            if not k or not k["action"]:
                return
            if k["action"] == "deck.chiffre":
                self.typed = (self.typed + k["args"]["d"])[:TYPED_MAX].lstrip("0") or "0"
            elif k["action"] == "deck.efface":
                self.typed = self.typed[:-1]
            elif k["action"] == "deck.ok":
                if self.typed:
                    value, self.typed = self.typed, ""
                    await self.hub.dispatch("exos.repondre", {"value": value, "id": self.typed_id})
            else:
                await self.hub.dispatch(k["action"], k["args"])
            self.sync(self.hub.snapshot())          # what was typed shows at once
            return
        if self._cartes(s):
            k = touches.touches(s)[key] if key < 15 else None
            if k:
                await self.hub.dispatch(k["action"], k["args"])
            return
        if key < len(NAV):
            await self.hub.dispatch("screen.show", {"screen": NAV[key]})
            return
        from .keys import row3
        k = row3(s["screen"], s)[key - len(NAV)] if key - len(NAV) < 5 else None
        if k:
            await self.hub.dispatch(k["action"], k["args"])

    def _image(self, label, fg, bg, fonts, icone=None, cadre=False):
        from PIL import Image, ImageDraw, ImageFont
        from StreamDeck.ImageHelpers import PILHelper
        img = PILHelper.create_key_image(self.deck, background=bg)
        draw = ImageDraw.Draw(img)
        w, h = img.size
        if icone:
            touches.image(ImageDraw, img, icone, fg, bg, cadre)
        plus = 5 if fonts and "jersey" in fonts[0] else 0       # its letters are small for their size
        for size in (13 + plus, 12 + plus, 11 + plus) if icone else (17 + plus, 15 + plus, 13 + plus, 11 + plus):
            font = _font(ImageFont, size, fonts)
            box = draw.multiline_textbbox((0, 0), label, font=font, align="center")
            if box[2] - box[0] <= w - 8:
                break
        draw.multiline_text((w / 2, h * .84 if icone else h / 2), label, font=font, fill=fg, anchor="mm", align="center", spacing=2)
        return PILHelper.to_native_key_format(self.deck, img)

    def sync(self, snap):
        """Redraw the keys whose label or colour changed."""
        if self.deck is None:
            return
        scr, theme = snap["screen"], snap["view"].get("theme", "retro")
        st, cartes, want = STYLES.get(theme, STYLES["retro"]), self._cartes(snap), {}
        exo = self._exo(snap)
        ringing = snap.get("reveil", {}).get("ring")
        eteint = self._eteint(snap) and not ringing
        if cartes:
            st = touches.styles(snap, "ecole" if ringing else "exo")
        fonts = tuple(st["font"])
        if eteint:
            want = dict.fromkeys(range(15), touches.NOIR)
        elif ringing:
            vide = ("", *[st.get("vide", st["bg"])] * 2, fonts)
            for i in range(15):
                want[i] = (ALARM_KEYS[i][0], *st["cur"], fonts) if i in ALARM_KEYS else vide
        elif exo is not None:                       # an exercise open on his face: its answers on the keys
            ink = {"num": (st["fg"], st["bg"]), "choix": (st["fg"], st["bg"]), "act": (st["act"], st.get("act_bg", st["bg"])), "vu": st["cur"],
                   "ok": st["cur"], "ko": (st["bg"], st["act"])}
            vide = ("", *[st.get("vide", st["bg"])] * 2, fonts)
            for i, k in enumerate(exo):
                want[i] = (k["label"], *ink[k["style"]], fonts) if k else vide
        elif cartes:
            want = dict(enumerate(touches.dessin(snap)))
        else:
            for i, k in enumerate(snap["keys"]["nav"]):
                want[i] = (k["label"], *st["cur"], fonts) if k["id"] == scr else (k["label"], st["fg"], st["bg"], fonts)
            for j, k in enumerate(snap["keys"]["row3"].get(scr, [None] * 5)):
                want[len(NAV) + j] = (k["label"], st["act"], st["bg"], fonts) if k else ("", st["bg"], st["bg"], fonts)
        changed = {i: v for i, v in want.items() if self.cache.get(i) != v}
        bright = 0 if eteint else int(self.cfg.get("brightness", 70))
        if not changed and bright == self.bright:
            return
        self.cache.update(changed)
        self.loop.run_in_executor(self.fil, self._write, changed, bright)

    def _write(self, changed, bright):
        try:
            with self.deck:
                if bright != self.bright:
                    self.deck.set_brightness(bright)
                    self.bright = bright
                for i, touche in changed.items():
                    self.deck.set_key_image(i, self._image(*touche))
        except Exception as e:                      # unplugged
            log.warning("Stream Deck lost: %s", e)
            self.deck, self.cache = None, {}
            self.hub.s["settings"]["deck"] = "débranché"


def _font(ImageFont, size, fonts):
    for f in fonts:
        try:
            font = ImageFont.truetype(f, size)
            if "Fredoka" in f or "Pixelify" in f:       # variable fonts: a bolder instance reads better on the keys
                try:
                    font.set_variation_by_name("SemiBold")
                except (OSError, ValueError):
                    pass
            return font
        except OSError:
            continue
    return ImageFont.load_default()
