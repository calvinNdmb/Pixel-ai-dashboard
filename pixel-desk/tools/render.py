"""Pictures for the README, from the same model as the STL files.

    python3 tools/render.py                    # all pictures into pixel-desk/
    python3 tools/render.py --only posts       # one picture: preview, inside, tower, noscrew, print, posts, sandwich, sdtest, v2
    python3 tools/render.py --ui DIR           # app screenshots (800 x 480 PNG) to show on the screen

The screen shows real screenshots of the Pixel app (tools/ui/, taken from pixel-app/).
Rendering is a small software rasterizer (scenelib.py): about a minute per view.
"""
import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import mocks  # noqa: E402
from scenelib import BOLD, label, render, tube  # noqa: E402

g = mocks.g
BEIGE = (0.90, 0.87, 0.78); BEIGE2 = (0.85, 0.82, 0.72); DARK = (0.05, 0.07, 0.06)
KEYS = [(0.86, 0.83, 0.73), (0.55, 0.62, 0.60), (0.92, 0.60, 0.33), (0.62, 0.70, 0.78), (0.78, 0.44, 0.40)]
METAL = (0.78, 0.79, 0.82); BRASS = (0.83, 0.68, 0.30); GREEN_PCB = (0.15, 0.55, 0.30); BLUE_PCB = (0.12, 0.30, 0.62)
WHITE_PART = (0.95, 0.95, 0.92); TEST_GREY = (0.8, 0.8, 0.84); TAPE_COL = (0.86, 0.30, 0.22)
PIN_COL = (0.93, 0.55, 0.20); CLIP_COL = (0.25, 0.55, 0.80)        # the pins and the stand's tube and clip, to tell them apart
RED, BLACK_WIRE, RIBBON = (0.85, 0.18, 0.15), (0.12, 0.12, 0.13), (0.93, 0.92, 0.88)
PI_COL = {"board": GREEN_PCB, "heatsink": (0.55, 0.57, 0.62), "sdcard": (0.2, 0.2, 0.25)}
S = (1300, 1200)


def mv(m, dx=0.0, dy=0.0, dz=0.0):
    m = m.copy(); m.apply_translation([dx, dy, dz]); return m


def persp(src, dst):
    A, B = [], []
    for (x, y), (X, Y) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -X * x, -X * y]); B.append(X)
        A.append([0, 0, 0, x, y, 1, -Y * x, -Y * y]); B.append(Y)
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def put_ui(img, proj, ui, dy=0.0, dz=0.0):
    """Paste an app screenshot on the picture area of the screen (seen through the window)."""
    vx, vz = g.screen_box(); vx += g.PIC_DX; vz += g.PIC_DZ; aw, ah = g.PIC_W / 2, g.PIC_H / 2; yf = g.y_glass() - 0.05 + dy; vz += dz
    dst = [proj(p) for p in [(vx - aw, yf, vz + ah), (vx + aw, yf, vz + ah), (vx + aw, yf, vz - ah), (vx - aw, yf, vz - ah)]]
    warped = ui.transform(img.size, Image.Transform.PERSPECTIVE, persp([(0, 0), (ui.width, 0), (ui.width, ui.height), (0, ui.height)], dst),
                          Image.Resampling.BICUBIC)
    mask = Image.new("L", img.size, 0); ImageDraw.Draw(mask).polygon([tuple(p) for p in dst], fill=255)
    img.paste(warped, (0, 0), mask)
    return img


def sheet(path, ims, titles, w):
    sh = Image.new("RGB", (w * len(ims), ims[0].height + 70), "white"); d = ImageDraw.Draw(sh)
    for i, (im, t) in enumerate(zip(ims, titles)):
        sh.paste(im, (i * w, 70)); d.text((i * w + 30, 20), t, fill=(30, 30, 30), font=BOLD)
    sh.save(path)
    print("saved", path)


def scene():
    asm, prn = g.build_all()
    body, mkeys, conn, plug = mocks.sd_module()
    keys = [(k, KEYS[i % 5]) for i, k in enumerate(mkeys)]
    scr = mocks.monitor_screen()
    parts = [(asm["PixelKeyboardBase"], BEIGE2), (asm["PixelKeyboardTop"], BEIGE), (body, (0.12, 0.13, 0.15)),
             (asm["PixelCase"], BEIGE), (asm["PixelCaseBottom"], BEIGE2), (asm["PixelStand"], BEIGE2),
             (asm["PixelStandTube"], BEIGE2), (asm["PixelStandClip"], BEIGE2),
             (asm["PixelMonitorFront"], BEIGE), (asm["PixelMonitorBack"], BEIGE), (scr["glass"], DARK), *keys]
    parts += [(m, BEIGE2) for k, m in asm.items() if k.startswith("PixelPin")]            # the pins: a slightly darker beige
    btn = mocks.power_button()
    extra = [(btn["button_head"], METAL)]
    if g.V2_PANEL:
        fp = mocks.front_parts()
        extra += [(m, METAL) for m in fp.values()]
        y0c = g.CASE_Y0
        extra += [(g.cyl_y(*g.TURBO_XZ, y0c - 4.0, y0c - 2.4, 9.0), (0.86, 0.86, 0.88))]
        for x, c in zip(g.LED3_X, [(0.2, 0.95, 0.35), (1.0, 0.62, 0.15)]):
            extra.append((g.cyl_y(x, g.LED3_Z, y0c - 4.5, y0c - 1.9, 3.0), c))
        extra.append((g.cyl_y(*g.LED5_XZ, y0c - 5.0, y0c - 1.9, 5.0), (0.3, 0.85, 1.0)))
        extra += [(g.kb_box(g.KB_LED_U[k] - 2.2, g.KB_LED_U[k] + 2.2, g.KB_LED_V - 0.9, g.KB_LED_V + 0.9, g.KB_TOP_T - 0.3, g.KB_TOP_T + 0.03),
                   [(0.2, 0.95, 0.35), (1.0, 0.62, 0.15), (0.2, 0.95, 0.35)][k]) for k in range(3)]
    return asm, prn, scr, parts + extra, (body, keys)


SPEAKER = (0.16, 0.16, 0.18)
SCR_COL = {"pcb": BLUE_PCB, "rings": BRASS, "dsi_connector": (0.85, 0.80, 0.70), "power_connector": WHITE_PART,
           "backlight_switch": WHITE_PART, "pi_standoffs": BRASS, "ribbon_fold": RIBBON, "power_wires": RED}


def screen_back(scr):
    """Everything on the back of the screen (PCB, rings, connectors...), coloured."""
    return [(m, SCR_COL.get(k, BLUE_PCB)) for k, m in scr.items() if k not in ("glass", "tape")]


def wires():
    """Paths of the cables: the screen's short ribbon and its two 5 V wires to the Pi just behind it, and the three
    cables that come up from the tower through the stand (power, Stream Deck, speaker)."""
    (cx, cz), yg = g.screen_box(), g.y_glass()
    z0 = g.MON_Z0
    yb = yg + g.SCR_T
    sp = mocks.scr_spots()
    x0s, x1s, y0s, y1s = g.RIBBON_SLOT; ys = (y0s + y1s) / 2
    pis = mocks.pi_blocks()
    dx, dz, dw = sp["dsi"][:3]
    a = np.array([cx + dx - dw / 2, yb + 1.5, cz + dz])
    pd = np.array(g.pi_world(3.1, 27.5, 5.5))
    out = [(tube([a, a + [-9, 2, 0], (a[0] - 9, pd[1] + 6, a[2]), (pd[0], pd[1] + 6, pd[2]), pd], 1.2), RIBBON)]
    px_, pz_ = sp["pwr"][:2]
    for k, (p, c) in enumerate(zip(g.SCR_PWR_PINS, (RED, BLACK_WIRE))):
        w0 = np.array([cx + px_ - 1.0 + 2.0 * k, yb + g.SCR_PWR[4], cz + pz_])
        b = np.array(g.pi_world(*g.gpio_xy(p), 2.5 + g.DUPONT[1] + 8.0))
        out.append((tube([w0, (w0[0], b[1] + 4, w0[2] - 4), (b[0], b[1] + 6, b[2] - 6), b], 0.75), c))
    low = g.PLATE_T + 4.0
    floor_m = z0 + g.WALL + 4.0
    def up(x):                                                      # through the tower's top, the stand and the monitor's floor
        return [(x, ys, low), (x, ys, g.CASE_H - 6), (x, ys, z0 + 12)]
    pw = pis["plug_power"].bounds
    end = (pw[0][0], (pw[0][1] + pw[1][1]) / 2, (pw[0][2] + pw[1][2]) / 2)
    out.append((tube([(g.PWR_IN_X, g.CASE_Y1 + 30, low), (g.PWR_IN_X, g.CASE_Y1 - 2, low), (g.PWR_IN_X, g.PWR_TIE_Y, low), *up(-5.5),
                      (end[0] - 4, ys, floor_m + 10), (end[0] - 6, end[1] + 10, end[2] - 20), (end[0] - 6, end[1], end[2]), end], g.PWR_CABLE_D / 2), BLACK_WIRE))
    for name, x, c, start in (("streamdeck", 0.0, (0.25, 0.25, 0.3), [(g.SD_CABLE_X, g.CASE_Y0 + 4, low)]),
                              ("speaker", 5.0, (0.35, 0.35, 0.4), [(g.spk_box()[0] - 3, g.spk_box()[2] + 20, low + 6)])):
        pb = pis[f"plug_{name}"].bounds
        end = ((pb[0][0] + pb[1][0]) / 2, (pb[0][1] + pb[1][1]) / 2, pb[0][2])
        out.append((tube([*start, *up(x), (end[0], ys - 6, floor_m), (end[0], end[1], end[2] - 6), end], g.USB_CABLE_D / 2), c))
    return out


def pi_parts():
    out = []
    for k, m in mocks.pi_blocks().items():
        if k.startswith("plug_dupont"):
            out.append((m, (0.08, 0.08, 0.09)))
        elif k.startswith("plug"):
            out.append((m, (0.25, 0.25, 0.3)))
        else:
            out.append((m, PI_COL.get(k, (0.75, 0.76, 0.80))))
    return out


def clip(meshes, keep):
    """Keep what is inside the box mesh `keep` (cut-away views)."""
    out = []
    lo, hi = keep.bounds
    for m, c in meshes:
        if not (np.all(m.bounds[0] < hi) and np.all(m.bounds[1] > lo)):
            continue
        if np.all(m.bounds[0] >= lo) and np.all(m.bounds[1] <= hi):
            out.append((m, c)); continue
        try:
            mm = m.intersection(keep, engine="manifold")
        except Exception:  # noqa: BLE001  (open meshes such as cable tubes: keep the triangles inside)
            inside = np.all((m.triangles_center >= lo) & (m.triangles_center <= hi), axis=1)
            mm = m.submesh([np.nonzero(inside)[0]], append=True) if inside.any() else None
        if mm is not None and len(mm.faces):
            out.append((mm, c))
    return out


def cut(meshes, x_min):
    return clip(meshes, g.slab(x_min, 500, -500, 500, -500, 500))


def do_preview(out_dir, ui_dir):
    asm, prn, scr, parts, _ = scene()
    im1, p1 = render(parts, (0.52, 0.78, -0.34), S, light=(0.35, -0.65, 0.70))
    put_ui(im1, p1, Image.open(ui_dir / "moderne-mood-neutre.png").convert("RGB"))
    im2, p2 = render(parts, (-0.50, 0.80, -0.33), S, light=(-0.35, -0.65, 0.70))
    put_ui(im2, p2, Image.open(ui_dir / "manga-meteo.png").convert("RGB"))
    sheet(out_dir / "preview.png", [im1, im2], ["Pixel, thème Moderne : visage", "Pixel, thème Manga : météo"], S[0])


def do_inside(out_dir, ui_dir):
    asm, prn, scr, parts, (body, keys) = scene()
    back = screen_back(scr)
    ex = [(mv(asm["PixelCaseBottom"], dz=-30), BEIGE2), (asm["PixelCase"], BEIGE), (mv(asm["PixelStand"], dz=22), BEIGE2),
          (mv(asm["PixelMonitorFront"], dy=-34, dz=45), BEIGE), (mv(scr["glass"], dy=-14, dz=45), DARK),
          *[(mv(m, dy=-14, dz=45), c) for m, c in back],
          (mv(asm["PixelMonitorBack"], dy=55, dz=45), BEIGE),
          (mv(asm["PixelKeyboardBase"], dy=-30), BEIGE2), (mv(body, dy=-30, dz=22), (0.12, 0.13, 0.15)),
          *[(mv(k, dy=-30, dz=22), c) for k, c in keys], (mv(asm["PixelKeyboardTop"], dy=-30, dz=48), BEIGE)]
    ex += [(mv(m, dy=8, dz=45), c) for m, c in pi_parts()]                  # the Pi: behind the screen, on its standoffs
    ex += [(mv(mocks.speaker(), dz=-30), SPEAKER)]
    ex += [(mv(asm["PixelStandTube"], dy=55, dz=78), CLIP_COL), (mv(asm["PixelStandClip"], dx=-150), CLIP_COL)]
    ex += [(mv(m, dy=-34, dz=45 + 22), PIN_COL) for k, m in asm.items() if k.startswith("PixelPin (monitor")]
    ex += [(mv(m, dx=18 * np.sign(m.centroid[0]), dy=-30), PIN_COL) for k, m in asm.items() if k.startswith("PixelPin (keyboard")]
    im3, p3 = render(ex, (0.60, 0.72, -0.36), S, light=(0.35, -0.65, 0.70))

    btn = mocks.power_button()
    solids = [p for p in parts if p[0] is not scr["glass"]] + [(scr["glass"], DARK)] + back + \
        [(btn["button_body"], METAL), (btn["button_nut"], METAL), (btn["button_wires"], RED)]
    inside = pi_parts() + wires() + [(mocks.speaker(), SPEAKER)]
    xc = -60.0
    im4, p4 = render(cut(solids, xc) + cut([(m, c) for m, c in inside], xc), (0.88, 0.33, -0.34), S, light=(0.7, -0.3, 0.65))
    cx, cz = g.screen_box()
    x0s, x1s, y0s, y1s = g.RIBBON_SLOT
    hs = mocks.pi_blocks()["heatsink"].bounds
    label(im4, p4, (hs[0][0], hs[1][1], hs[1][2]), "Raspberry Pi 4,\nderrière l'écran", 150, -210, (30, 130, 60))
    label(im4, p4, (2, (y0s + y1s) / 2, g.CASE_H + 4), "Dans le conduit du pied : les câbles\nd'alimentation, du Stream Deck\net de l'enceinte", 200, -90, (200, 140, 30))
    label(im4, p4, (g.PWR_IN_X, g.CASE_Y1, 5), "Le câble d'alimentation\nentre en bas, à l'arrière", 60, 130, (30, 30, 30))
    label(im4, p4, (xc, g.y_glass() + 1, cz + 35), "Écran 7\" Freenove\n(carte bleue)", -60, -120, (40, 40, 40))
    bx, bz, _, _ = g.mon_btn()
    label(im4, p4, (bx, g.MON_F - 2, bz), "Bouton d'allumage 12 mm", 40, 160, (90, 90, 90))
    sp = mocks.scr_spots()
    label(im4, p4, (cx + sp["pwr"][0], g.y_pcb_back() + 6, cz + sp["pwr"][1]), "Prise blanche :\nfils 5 V et GND", -280, 80, (200, 50, 50))
    sheet(out_dir / "preview-inside.png", [im3, im4], ["Vue éclatée", "Vue en coupe : ce qu'il y a dedans"], S[0])


def do_tower(out_dir):
    """Inside the tower, seen from behind with its top cut off: the power cable's notch and zip tie, the three cables
    going up to the slot, the speaker against the right wall behind the side vents."""
    asm, *_ = scene()
    walls = clip([(asm["PixelCase"], BEIGE)], g.slab(-500, 500, -500, 500, -5, 30.0))
    cables = clip(wires(), g.slab(-500, 500, g.CASE_Y0, 500, -5, 58.0))
    view = walls + [(asm["PixelCaseBottom"], BEIGE2), (mocks.speaker(), SPEAKER)] + cables
    im, pr = render(view, (0.45, -0.62, -0.64), (1500, 1000), light=(0.3, 0.5, 0.8), pad=90)
    sb = g.spk_box()
    label(im, pr, ((sb[0] + sb[1]) / 2, (sb[2] + sb[3]) / 2, sb[5]), "Mini enceinte USB,\nface aux fentes du côté", 40, -265, (70, 70, 80))
    label(im, pr, (g.PWR_IN_X, g.CASE_Y1, 6), "Encoche du câble\nd'alimentation", 150, 60, (30, 30, 30))
    label(im, pr, (g.PWR_IN_X, g.PWR_TIE_Y, 6), "Collier de serrage\n(2 fentes dans le fond)", 250, -60, (30, 30, 30))
    x0s, x1s, y0s, y1s = g.RIBBON_SLOT
    label(im, pr, (0, (y0s + y1s) / 2, 56), "Vers le pied, puis le Pi :\nalimentation, Stream Deck, enceinte", -150, -170, (200, 140, 30))
    label(im, pr, (g.SD_CABLE_X, g.CASE_Y0 + 4, 8), "Câble du Stream Deck", -60, -130, (60, 60, 70))
    sheet(out_dir / "preview-tower.png", [im], ["Dans la tour (dessus enlevé, vue de l'arrière)"], 1500)


def do_noscrew(out_dir):
    """What holds what, without a screw: the monitor's pin (top) and hook (bottom) in a cut, the stand's tube and clip in
    a cut, and the bottom of the tower seen from above (the keyboard's rails, the bottom plate's latch)."""
    asm, _, scr, *_ = scene()
    bezel, back = asm["PixelMonitorFront"], asm["PixelMonitorBack"]
    yr = g.MON_F + g.BEZ_D
    tg = g.back_tongues()
    xt = tg[1][0]
    pins = [(m, PIN_COL) for k, m in asm.items() if k.startswith("PixelPin (monitor")]
    view = [(bezel, BEIGE), (back, BEIGE2), (scr["glass"], DARK)] + screen_back(scr) + pins
    side, lit = (-0.96, 0.22, -0.17), (0.6, -0.35, 0.72)
    size, pad = (900, 760), 170
    # the top of the monitor: a slice through a pinned tongue
    keep = g.slab(xt - 16, xt, g.MON_F - 1, yr + 22, g.MON_Z0 + g.BEZ_H - 24, 400)
    im1, p1 = render(clip(view, keep), side, size, light=lit, pad=pad)
    P = g.mon_pins()[1][1]
    label(im1, p1, (xt, P[1], P[2] + 1.0), "Goupille, enfoncée par\nle dessus du cadre", -60, -150, (190, 110, 30))
    label(im1, p1, (xt, yr + 3.0, tg[1][1] + 1.5), "Languette de l'arrière\ndu moniteur", 40, 190, (90, 90, 90))
    label(im1, p1, (xt, P[1], P[2] - g.PIN_BUMP[1] - 0.4), "Ses 2 bosses se\nclipsent ici", -150, 150, (190, 110, 30))
    label(im1, p1, (xt, g.MON_F + 3.0, g.MON_Z0 + g.BEZ_H - 6.0), "Cadre", -110, -70, (90, 90, 90))
    # the chin: a slice through a hook
    xb, zb0, zb1, _ = tg[3]
    keep = g.slab(xb - 16, xb, g.MON_F - 1, yr + 22, -10, g.MON_Z0 + 24)
    im2, p2 = render(clip(view, keep), side, size, light=lit, pad=pad)
    label(im2, p2, (xb, yr - g.BACK_TONGUE[1] + 1.0, zb0 - 0.8), "Dent du crochet,\nderrière le seuil", -130, 170, (90, 90, 90))
    label(im2, p2, (xb, yr - 4.0, zb1 + g.HOOK_ROOM - 1.0), "De la place au-dessus :\nl'arrière entre penché", -40, -170, (90, 90, 90))
    label(im2, p2, (xb, yr + 5.0, zb0 + 2.0), "Languette de l'arrière", 30, 150, (90, 90, 90))
    # the stand: the tube through monitor floor, stand and tower top, the clip under the tower's top
    tube, clip_ = asm["PixelStandTube"], asm["PixelStandClip"]
    z_end, g0, g1, zf, z_top = g.tube_z()
    x0t, x1t, y0t, y1t = g.tube_box()
    cables = [(m, c) for m, c in zip(mocks.cable_bundle().values(), (BLACK_WIRE, (0.25, 0.25, 0.3), (0.35, 0.35, 0.4)))]
    stand_view = [(asm["PixelCase"], BEIGE), (asm["PixelStand"], BEIGE2), (back, BEIGE), (tube, CLIP_COL), (clip_, PIN_COL)] + cables
    keep = g.slab(-26, 0.0, y0t - 26, y1t + 26, z_end - 6, z_top + 8)
    im3, p3 = render(clip(stand_view, keep), side, size, light=lit, pad=pad)
    label(im3, p3, (0, y1t + g.TUBE_FLANGE[0] - 2, z_top), "Collerette du conduit,\ndans le moniteur", 20, -150, (40, 110, 170))
    label(im3, p3, (0, y1t + 2.5, g0 + 1.5), "Fourche, glissée sous\nle dessus de la tour", 30, 150, (190, 110, 30))
    label(im3, p3, (0, (y0t + y1t) / 2, z_top + 2), "Les 3 câbles\nmontent dedans", -170, -150, (60, 60, 60))
    label(im3, p3, (0, y0t - 14, g.CASE_H + g.STAND_H / 2), "Pied", -150, 30, (90, 90, 90))
    # the bottom of the tower from above: rails, plate, latch
    low = [(asm["PixelCase"], BEIGE), (asm["PixelCaseBottom"], BEIGE2), (asm["PixelKeyboardBase"], (0.72, 0.69, 0.60))]
    keep = g.slab(-200, 200, g.KB_D - 14, 400, -5, 6.0)
    im4, p4 = render(clip(low, keep), (0.10, 0.36, -0.93), (1300, 760), light=(0.3, -0.4, 0.86), pad=150)
    bx0, bx1, by0, by1, bz = g.latch_block()
    label(im4, p4, (bx1 + 1.0, by0 - 2.0, g.PLATE_T), "Le bras à ressort du fond\nclique devant ce taquet", 190, -40, (190, 110, 30))
    label(im4, p4, (g.RAIL_X, g.rail_y()[1], 6.0), "Rail du clavier, dans\nune encoche de la tour", -330, 60, (40, 110, 170))
    px0, px1, py0, py1 = g.plate_box()
    label(im4, p4, (20.0, py1 + 3.5, 1.0), "Le fond entre 7 mm en arrière,\npuis glisse vers l'avant", 40, -90, (60, 60, 60))
    hy0, hy1 = g.plate_hooks()[1]
    label(im4, p4, (px1 - 0.5, (hy0 + hy1) / 2 - g.PLATE_SLIDE, g.PLATE_T), "Encoche : un des rebords\nde la tour passe ici", -420, -30, (90, 90, 90))
    label(im4, p4, (0.0, g.KB_D - 7, 6.0), "Clavier", 60, 70, (90, 90, 90))
    w = [size[0], size[0], size[0], 1300]
    sh = Image.new("RGB", (sum(w), 760 + 70), "white"); d = ImageDraw.Draw(sh)
    titles = ["Haut du moniteur : la goupille (coupe)", "Bas du moniteur : le crochet (coupe)", "Le pied : un conduit et sa fourche (coupe)",
              "Bas de la tour, vu de dessus (coupé à 6 mm du sol)"]
    x = 0
    for im, t, wi in zip([im1, im2, im3, im4], titles, w):
        sh.paste(im, (x, 70)); d.text((x + 30, 20), t, fill=(30, 30, 30), font=BOLD); x += wi
    sh.save(out_dir / "preview-noscrew.png")
    print("saved", out_dir / "preview-noscrew.png")


def do_print(out_dir):
    asm, prn, *_ = scene()
    layout = {"PixelCase": (0, 0), "PixelMonitorFront": (222, 0), "PixelStand": (420, 0),
              "PixelCaseBottom": (0, 175), "PixelKeyboardBase": (218, 175), "PixelKeyboardTop": (366, 175),
              "ScreenFitTest": (515, 175), "ScreenMountTest": (515, 300), "ScreenPostTest": (500, 20), "PixelMonitorBack": (230, 330),
              "PixelStandTube": (430, 85), "PixelStandClip": (470, 85)}
    tests = ("ScreenFitTest", "ScreenMountTest", "ScreenPostTest")
    plate = []
    for name, (x, y) in layout.items():
        m = prn[name].copy(); m.apply_translation([-m.bounds[0][0] + x, -m.bounds[0][1] + y, 0])
        plate.append((m, TEST_GREY if name in tests else BEIGE))
    for k in range(6):                                              # the 6 pins
        m = prn["PixelPin"].copy(); m.apply_translation([-m.bounds[0][0] + 430 + 13 * (k % 3), -m.bounds[0][1] + 132 + 15 * (k // 3), 0])
        plate.append((m, BEIGE))
    im5, _ = render(plate, (0.35, 0.60, -0.72), (1300, 1100), light=(0.3, -0.5, 0.8))
    im5.save(out_dir / "preview-print.png")
    print("saved", out_dir / "preview-print.png")


def do_posts(out_dir):
    """The screen is held by the CRT back's 4 posts: the back seen from the front (left), and a cut through two
    posts with the screen in place (right)."""
    asm, _, scr, *_ = scene()
    cx, cz = g.screen_box()
    back = asm["PixelMonitorBack"]
    im1, p1 = render([(back, BEIGE)], (0.35, 0.88, -0.30), (1100, 900), light=(0.35, -0.65, 0.70))
    (hx, hz) = g.scr_holes(cx, cz)[3]
    c0, c1 = g.cup_y()
    label(im1, p1, (hx, c0, hz), "Poteau avec sa coupelle :\nelle se pose sur une bague", -420, -90, (150, 110, 30))
    yr = g.MON_F + g.BEZ_D
    tg = g.back_tongues()
    (xt, _, zt1, _), (xb, zb0, _, _) = tg[1], tg[3]
    label(im1, p1, (xt, yr - g.BACK_TONGUE[1] / 2, zt1), "Languette du haut :\nune goupille la traverse", -150, 150, (190, 110, 30))
    label(im1, p1, (xb, yr - g.BACK_TONGUE[1] + 1, zb0), "Crochet du bas", -150, -90, (90, 90, 90))

    xc = g.SCR_W / 2 - g.SCR_HOLE_IN
    keep = g.slab(cx + 58, cx + 100, -500, g.MON_F + g.BEZ_D + 22, hz - 14, hz)
    view = [(asm["PixelMonitorFront"], BEIGE), (back, BEIGE), (scr["glass"], DARK)] + screen_back(scr)
    im2, p2 = render(clip(view, keep), (-0.30, 0.45, -0.84), (1100, 900), light=(-0.3, -0.4, 0.86), pad=60)
    yb = g.y_pcb_back()
    label(im2, p2, (cx + xc, c1, hz), "Le poteau appuie\nsur la bague en laiton", 60, -220, (150, 110, 30))
    label(im2, p2, (cx + 62, g.y_glass() + 1, hz), "Vitre posée sur\nle bord de la fenêtre", 120, 260, (40, 40, 40))
    label(im2, p2, (cx + 62, yb - 0.5, hz), "Carte bleue", -120, -150, (30, 60, 140))
    sheet(out_dir / "preview-posts.png", [im1, im2], ["L'arrière du moniteur : 4 poteaux", "En coupe : l'écran tenu entre le cadre et les poteaux"], 1100)


def do_sandwich(out_dir):
    """The sandwich test, seen from behind: opened (front, screen with the Pi on its back, back frame), and closed
    with everything plugged in."""
    _, _, scr, *_ = scene()
    front, back = g.build_sandwich_test()
    cx, cz = g.screen_box()
    front.apply_translation([cx, g.y_lip(), cz]); back.apply_translation([cx, g.y_lip(), cz])
    grey = (0.80, 0.80, 0.84)
    screen = [(scr["glass"], DARK)] + screen_back(scr)
    pi = pi_parts()
    view, lit = (-0.55, -0.72, -0.42), (-0.3, 0.6, 0.7)
    place = np.array([cx, g.y_lip(), cz])
    pins = [g.pin_at(place + np.array(P), A, Wd) for _, P, A, Wd in g.sw_pins()]
    opened = [(front, grey)] + [(mv(m, dy=30), c) for m, c in screen + pi] + [(mv(back, dy=95), grey)] + [(mv(m, dz=22), PIN_COL) for m in pins]
    im1, p1 = render(opened, view, (1150, 900), light=lit, pad=70)
    (hx, hz) = g.scr_holes(cx, cz)[1]
    label(im1, p1, (hx, g.cup_y()[0] + 95, hz), "4 poteaux à coupelle,\nceux du moniteur", -30, 250, (150, 110, 30))
    yj, z_top, z_bot = g.sw_joint()
    tg = g.sw_tongues()
    (xb, zb0, _, _) = tg[2]
    label(im1, p1, (cx + xb, g.y_lip() + yj - 4 + 95, cz + zb0), "2 crochets en bas", 60, 150, (60, 60, 60))
    label(im1, p1, (pins[0].centroid[0], pins[0].centroid[1], pins[0].bounds[1][2] + 22), "2 goupilles en haut", 130, -60, (190, 110, 30))
    hs = mocks.pi_blocks()["heatsink"].bounds
    label(im1, p1, ((hs[0][0] + hs[1][0]) / 2, hs[1][1] + 30, hs[1][2]), "Le Pi, sur les\nentretoises de l'écran", 170, -170, (30, 130, 60))
    closed = [(front, grey), (back, grey)] + screen + pi + [(m, PIN_COL) for m in pins]
    im2, p2 = render(closed, view, (1150, 900), light=lit, pad=70)
    ub = mocks.pi_blocks()["plug_streamdeck"].bounds
    label(im2, p2, ((ub[0][0] + ub[1][0]) / 2, ub[1][1], ub[0][2]), "Les 2 prises USB coudées\npassent dans l'encoche", 130, 20, (60, 60, 70))
    pb = mocks.pi_blocks()["plug_power"].bounds
    label(im2, p2, (pb[0][0], pb[1][1], pb[1][2]), "Alimentation sur\nl'adaptateur USB-C coudé", -560, -150, (30, 30, 30))
    sheet(out_dir / "preview-sandwich.png", [im1, im2], ["Test sandwich, ouvert (vu de l'arrière)", "Fermé sans vis (2 crochets, 2 goupilles), tout branché"], 1150)


def do_sdtest(out_dir):
    """The Stream Deck fit test: as printed, and pressed onto the bare module (keys through the windows)."""
    _, prn, *_ = scene()
    im1, _ = render([(prn["StreamDeckFitTest"], (0.8, 0.8, 0.84))], (0.35, 0.60, -0.72), (1100, 900), light=(0.3, -0.5, 0.8), pad=80)
    body, mkeys, _, _ = mocks.sd_module()
    test = g.kb_local(g.build_sd_fit_test())
    on = [(test, (0.8, 0.8, 0.84)), (body, (0.12, 0.13, 0.15))] + [(k, KEYS[i % 5]) for i, k in enumerate(mkeys)]
    im2, p2 = render(on, (0.45, 0.80, -0.40), (1100, 900), light=(0.35, -0.65, 0.70), pad=80)
    u0, u1, v0, v1 = g.mod_pocket()
    label(im2, p2, tuple(g.kb_world(u0 - g.SDTEST_RIM / 2, (v0 + v1) / 2, -g.MOD_DEPTH / 2)), "Bord du logement\n(comme le socle)",
          40, 230, (60, 60, 60))
    u, v = g.module_uv(g.MOD_KEY_X[-1], g.MOD_KEY_Y[0])
    label(im2, p2, tuple(g.kb_world(u, v, 3.0)), "15 touches dans\nles vraies fenêtres", 60, -170, (180, 90, 40))
    sheet(out_dir / "preview-sdtest.png", [im1, im2], ["StreamDeckFitTest, à plat comme imprimé", "Posé sur le module du Stream Deck"], 1100)


def do_v2(out_dir):
    old = g.V2_PANEL
    g.V2_PANEL = True
    try:
        asm, prn, scr, parts, _ = scene()
        near = clip(parts, g.slab(-60, 120, -10, 160, -1, g.CASE_H - 0.05))
        im, p = render(near, (-0.40, 0.84, -0.36), (1300, 900), light=(-0.35, -0.65, 0.70))
        label(im, p, (g.TURBO_XZ[0], g.CASE_Y0 - 3, g.TURBO_XZ[1] + 6), "Turbo 12 mm", -120, -170, (60, 60, 60))
        label(im, p, (g.LED5_XZ[0], g.CASE_Y0 - 3, g.LED5_XZ[1] + 3), "LED RVB", -180, -110, (40, 120, 200))
        label(im, p, (g.LED3_X[0], g.CASE_Y0 - 3, g.LED3_Z + 2), "2 voyants 3 mm", -260, -40, (200, 120, 30))
        label(im, p, tuple(g.kb_world(g.KB_LED_U[1], g.KB_LED_V, g.KB_TOP_T)), "3 LED du ruban\nsous des fenêtres", 120, 90, (40, 140, 60))
        sheet(out_dir / "preview-v2.png", [im], ["v2 : vrais boutons et vrais voyants (option)"], 1300)
    finally:
        g.V2_PANEL = old


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ui", type=Path, default=HERE / "ui", help="folder with the app screenshots")
    ap.add_argument("--out", type=Path, default=HERE.parent, help="where to write the PNG files")
    ap.add_argument("--only", choices=["preview", "inside", "tower", "noscrew", "print", "posts", "sandwich", "sdtest", "v2"])
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    jobs = {"preview": lambda: do_preview(a.out, a.ui), "inside": lambda: do_inside(a.out, a.ui), "tower": lambda: do_tower(a.out),
            "noscrew": lambda: do_noscrew(a.out), "print": lambda: do_print(a.out),
            "posts": lambda: do_posts(a.out), "sandwich": lambda: do_sandwich(a.out), "sdtest": lambda: do_sdtest(a.out), "v2": lambda: do_v2(a.out)}
    for k, job in jobs.items():
        if a.only in (None, k):
            job()


if __name__ == "__main__":
    main()
